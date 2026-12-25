/* TSL: przeniesione z wersji WebGL 2 */
import { struct, Fn, vec4, int, vec2, ivec2, floor, mod, float, If, add, mul, fract, abs, smoothstep, sqrt, min, sub, max, pow, vec3, mix, length, dot } from 'three/tsl';
import { uO, uMz, uTm, uMs, uFs_l, uMg0, uBs, uVP, uKs } from '../dane.js';
import { h4 } from './glazy.js';
import { mzO, brT, przW, prz, mzP } from './przyboj.js';
import { hgt } from './teren.js';
import { usQ, usI, skl } from './rzezba.js';
import { vn } from './szum.js';
import { sunT, irr, PI } from './atmosfera.js';


export const Bz = struct( {
	kl: 'vec4',
	Q: 'vec2',
	K: 'vec4'
}, 'Bz' );

export const bryzV = /*@__PURE__*/ Fn( ( [ id, a ] ) => {

	const r_ = Bz().toVar();
	r_.get( 'kl' ).assign( vec4( 0., 0., - 1., 1. ) );
	r_.get( 'Q' ).assign( a );
	r_.get( 'K' ).assign( vec4( 0. ) );
	const ce = int( id.div( 4 ) ).toVar();
	const g = vec2( ivec2( ce.mod( 48 ), ce.div( 48 ) ).sub( 24 ) ).toVar();
	const c = vec2( floor( uO.xy.div( 9. ) ).add( g ) ).toVar();
	const h = vec4( h4( mod( c, 2048. ).add( float( id.mod( 4 ) ).mul( 17. ) ) ) ).toVar();
	const p = vec2( c.add( h.xy ).mul( 9. ) ).toVar();

	If( mzO( p ).lessThan( .5 ), () => {

		return r_;

	} );

	const zb = float( hgt( p, 0. ) ).toVar();
	const uq = vec4( usQ( p ) ).toVar();
	const sk = float( 0. ).toVar();

	If( usI( uq ), () => {

		sk.assign( skl( p, uq ) );

	} );

	If( zb.greaterThan( uMz.x.add( 2.5 ) ), () => {

		return r_;

	} );

	const T0 = float( add( 1.1, mul( .9, h.z ) ) ).toVar();
	const t0 = float( uTm.div( T0 ).add( h.w.mul( 7. ) ) ).toVar();
	const t = float( fract( t0 ).mul( T0 ) ).toVar();
	const q = vec2( p ).toVar();
	const si = float( 0. ).toVar(), vz = float( add( 1.2, mul( 1.5, h.x ) ) ).toVar(), rz = float( .35 ).toVar(), kl_ = float( 0. ).toVar();

	If( usI( uq ).and( abs( uq.z.sub( 41. ) ).lessThan( .5 ) ).and( uq.x.greaterThan( - 13. ) ).and( uq.x.lessThan( - 1. ) ).or( sk.greaterThan( 1.2 ) ), () => {

		const f = float( uMs.x.add( brT( p ).div( uMs.y ) ).sub( p.x.mul( .0016 ) ).add( mul( .55, vn( p.mul( vec2( .0042, .0021 ) ).add( 7. ) ).sub( .5 ) ) ).add( mul( .10, vn( p.mul( .021 ) ).sub( .5 ) ) ) ).toVar();
		t.assign( fract( f.sub( mul( .02, h.z ) ) ).mul( uMs.y ) );
		const hn = float( add( .42, mul( 1.05, vn( vec2( mod( floor( f ), 97. ).mul( 7.31 ), p.x.div( 260. ) ) ) ) ) ).toVar();
		const si0 = float( smoothstep( .8, 3.5, uMz.w.mul( hn ) ) ).toVar();
		vz.assign( add( 4., mul( 9., h.x ) ).mul( sqrt( uMz.w.mul( hn ).mul( .4 ) ) ) );
		T0.assign( mul( 2., vz ).div( 9.81 ).add( .4 ) );

		If( t.lessThan( T0 ), () => {

			si.assign( si0.mul( smoothstep( T0, T0.mul( .5 ), t ) ) );

		} );

		rz.assign( add( .9, mul( .9, h.y ) ) );
		kl_.assign( 1. );

	} ).Else( () => {

		const e = float( min( uMz.x.sub( zb ), 9. ) ).toVar();

		If( e.lessThan( .4 ), () => {

			return r_;

		} );

		const pw = float( przW( p, e ) ).toVar();
		const s = float( uFs_l( p.div( 1531. ), 0., 0. ).a.mul( sub( 1., pw ) ).add( uFs_l( p.div( 233. ), 1., 0. ).a.mul( .5 ).mul( sub( 1., pw ) ) ) ).toVar();

		If( pw.greaterThan( .05 ), () => {

			s.assign( max( s, prz( p, brT( p ), e ).z.mul( pw ).mul( 1.2 ) ) );

		} );

		si.assign( smoothstep( .55, .95, s ).mul( smoothstep( 9., 24., uMs.w.add( uMz.w.mul( 2. ) ) ) ).mul( smoothstep( 0., .12, t.div( T0 ) ) ).mul( pow( sub( 1., t.div( T0 ) ), 1.5 ) ).mul( .55 ) );

	} );

	If( si.lessThan( .01 ), () => {

		return r_;

	} );

	const w = vec3( mzP( p, 1. ) ).toVar();
	const wi = vec2( uMg0.zw.mul( uMs.w ).mul( mix( .75, .22, kl_ ) ) ).toVar();
	const P_ = vec3( p.add( w.xy ).add( wi.mul( t ).mul( add( .5, mul( .5, min( t, 1. ) ) ) ) ), max( w.z, uMz.x.sub( 1. ) ).add( vz.mul( t ) ).sub( mul( 4.9, t ).mul( t ).mul( mix( .35, 1., kl_ ) ) ) ).toVar();
	const v = vec3( P_.sub( uO ) ).toVar();
	const d = float( length( v ) ).toVar();

	If( d.lessThan( 2. ), () => {

		return r_;

	} );

	const s = float( rz.mul( add( .5, mul( 1.5, t ) ) ) ).toVar();
	const wd = vec3( uMg0.zw, 0. ).toVar();
	const R_ = vec2( dot( wd, vec3( uBs[ 0 ][ 0 ], uBs[ 1 ][ 0 ], uBs[ 2 ][ 0 ] ) ), 0. ).toVar();
	const P2 = vec3( P_.add( uBs.mul( vec3( a.mul( s ).mul( vec2( add( 1., mul( 1.6, sub( 1., kl_ ) ).mul( smoothstep( 8., 30., uMs.w ) ) ), 1. ) ), 0. ) ) ) ).toVar();
	const e2 = vec3( P2.sub( uO ) ).toVar();
	e2.z.subAssign( dot( e2.xy, e2.xy ).div( 12742000. ) );
	r_.get( 'kl' ).assign( uVP.mul( vec4( e2, 1. ) ) );
	const co = vec3( sunT( uMz.x ).mul( max( uKs.z.add( .12 ), 0. ) ).mul( .45 ).add( irr( uMz.x ) ).mul( .80 ).div( PI ) ).toVar();
	r_.get( 'K' ).assign( vec4( co, si.mul( smoothstep( 2., 7., d ) ).mul( smoothstep( 230., 120., d ) ) ) );

	return r_;

}, { id: 'int', a: 'vec2', return: 'Bz' } );

export const bryzF = /*@__PURE__*/ Fn( ( [ Q, K ] ) => {

	const r2 = float( dot( Q, Q ) ).toVar();

	If( r2.greaterThan( 1. ), () => {

		return vec4( 0. );

	} );

	const n = float( vn( Q.mul( 2.3 ).add( K.a.mul( 31. ) ) ).mul( .6 ).add( vn( Q.mul( 5.7 ).add( 9. ) ).mul( .4 ) ) ).toVar();
	const a = float( K.a.mul( sub( 1., r2 ) ).mul( sub( 1., r2 ) ).mul( smoothstep( .25, .75, n.add( mul( .25, sub( 1., r2 ) ) ) ) ) ).toVar();

	return vec4( K.rgb.mul( a ), a );

}, { Q: 'vec2', K: 'vec4', return: 'vec4' } );
